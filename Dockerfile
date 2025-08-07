FROM 10.17.14.161:12888/register:v0.1
RUN cd /home
COPY dist.tar.gz .
RUN tar -zxvf dist.tar.gz \
    && rm dist.tar.gz
